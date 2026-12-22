import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 10, 20) == True{} : Bool}

law cell_2:
  {Model.cell(11, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 20, 11, 20) == True{} : Bool}

law cell_3:
  {Model.cell(12, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 20, 12, 20) == True{} : Bool}

law cell_4:
  {Model.cell(13, 20, 32, 26, 12770, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 20, 13, 20) == True{} : Bool}

law cell_5:
  {Model.cell(14, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 20, 14, 20) == True{} : Bool}

law cell_6:
  {Model.cell(15, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(14, 20, 15, 20) == True{} : Bool}

law cell_7:
  {Model.cell(15, 19, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(15, 20, 15, 19) == True{} : Bool}

law cell_8:
  {Model.cell(15, 18, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(15, 19, 15, 18) == True{} : Bool}

law cell_9:
  {Model.cell(15, 17, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(15, 18, 15, 17) == True{} : Bool}

law cell_10:
  {Model.cell(15, 16, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(15, 17, 15, 16) == True{} : Bool}

law cell_11:
  {Model.cell(15, 15, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(15, 16, 15, 15) == True{} : Bool}

law cell_12:
  {Model.cell(15, 14, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(15, 15, 15, 14) == True{} : Bool}

law cell_13:
  {Model.cell(15, 13, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(15, 14, 15, 13) == True{} : Bool}
