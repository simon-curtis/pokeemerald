import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(18, 27, 40, 36, 12568, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(17, 27, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(18, 27, 17, 27) == True{} : Bool}

law cell_2:
  {Model.cell(16, 27, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(17, 27, 16, 27) == True{} : Bool}

law cell_3:
  {Model.cell(15, 27, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(16, 27, 15, 27) == True{} : Bool}

law cell_4:
  {Model.cell(14, 27, 40, 36, 12801, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(15, 27, 14, 27) == True{} : Bool}
